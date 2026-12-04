'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import {
  Map as LeafletMap,
  TileLayer,
  Marker,
  CircleMarker,
  Polygon,
  divIcon,
} from 'leaflet';
import 'leaflet/dist/leaflet.css';
import carBoundaryData from '@/data/car_boundary.json';
import provinceBoundaryData from '@/data/car_province_boundaries.json';

export interface MappedDeliverySite {
  key: string;
  municipality: string;
  province: string;
  lat: number;
  lng: number;
  totalUnits: number;
  dropCount: number;
  fundSources: string[];
  seasons: string[];
  topProducts: { product: string; qty: number; unit: string }[];
}

interface CarDeliveryMapProps {
  sites: MappedDeliverySite[];
  selectedSiteKey: string | null;
  onSelectSite: (siteKey: string | null) => void;
}

// Exact OpenStreetMap Cordillera Administrative Region (CAR) administrative boundary polygon
const CAR_BOUNDARY_COORDS: [number, number][] = carBoundaryData as [number, number][];
const PROVINCE_BOUNDARIES = provinceBoundaryData as unknown as Record<string, [number, number][]>;

const CAR_PROVINCES = new Set([
  'Abra',
  'Apayao',
  'Benguet',
  'Ifugao',
  'Kalinga',
  'Mountain Province',
]);

const isWithinCAR = (site: MappedDeliverySite): boolean =>
  CAR_PROVINCES.has(site.province) &&
  site.lat >= 16.05 &&
  site.lat <= 18.70 &&
  site.lng >= 120.25 &&
  site.lng <= 121.85;

const PROVINCE_COLORS: Record<string, string> = {
  Abra: '#205039',
  Apayao: '#2c6848',
  Benguet: '#4b6356',
  Ifugao: '#c29424',
  Kalinga: '#17392b',
  'Mountain Province': '#8f6d24',
};

const formatNumber = (n: number) =>
  new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 }).format(n);

export default React.memo(function CarDeliveryMap({
  sites,
  selectedSiteKey,
  onSelectSite,
}: CarDeliveryMapProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const layersRef = useRef<(Marker | CircleMarker)[]>([]);
  const boundaryLayerRef = useRef<Polygon | null>(null);
  const sitesRef = useRef<MappedDeliverySite[]>(sites);
  sitesRef.current = sites;
  const onSelectSiteRef = useRef(onSelectSite);
  onSelectSiteRef.current = onSelectSite;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [highlightedProvince, setHighlightedProvince] = useState<string | null>(null);

  useEffect(() => {
    const handleFsChange = () => {
      const active = document.fullscreenElement === wrapperRef.current;
      setIsFullscreen(active);
      requestAnimationFrame(() => {
        mapInstanceRef.current?.invalidateSize({ animate: false });
      });
      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize({ animate: false });
      }, 200);
    };
    document.addEventListener('fullscreenchange', handleFsChange);

    const el = mapContainerRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        mapInstanceRef.current?.invalidateSize({ animate: false });
      });
      ro.observe(el);
    }

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      ro?.disconnect();
    };
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && wrapperRef.current) {
        await wrapperRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback if browser blocks fullscreen
    }
  };

  // Initialize Leaflet Map centered on Cordillera Administrative Region (unlocked panning/zooming)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = new LeafletMap(mapContainerRef.current, {
      center: [17.32, 121.02],
      zoom: 8,
      zoomControl: true,
      preferCanvas: true,
      attributionControl: false,
    });

    new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      boundaryLayerRef.current?.remove();
      boundaryLayerRef.current = null;
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current.clear();
      layersRef.current = [];
    };
  }, []);

  // Shift highlighted border to a specific province when clicked in the legend
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (boundaryLayerRef.current) {
      boundaryLayerRef.current.remove();
      boundaryLayerRef.current = null;
    }

    if (highlightedProvince && PROVINCE_BOUNDARIES[highlightedProvince]) {
      const color = PROVINCE_COLORS[highlightedProvince] || '#17392b';
      const poly = new Polygon(PROVINCE_BOUNDARIES[highlightedProvince], {
        color,
        weight: 3,
        fillColor: color,
        fillOpacity: 0.16,
      }).addTo(map);
      boundaryLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [36, 36], maxZoom: 11, animate: true });
    } else {
      const poly = new Polygon(CAR_BOUNDARY_COORDS, {
        color: '#17392b',
        weight: 2.5,
        dashArray: '6, 4',
        fillColor: '#2c6848',
        fillOpacity: 0.08,
      }).addTo(map);
      boundaryLayerRef.current = poly;
    }
  }, [highlightedProvince]);

  // Render & update delivery site markers whenever filtered sites change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers/circles
    layersRef.current.forEach((layer) => layer.remove());
    layersRef.current = [];
    markersRef.current.clear();

    // Only plot delivery sites within the Cordillera Administrative Region (CAR)
    const carSites = sites.filter(isWithinCAR);
    const maxUnits = Math.max(1, ...carSites.map((s) => s.totalUnits));

    carSites.forEach((site) => {
      const color = PROVINCE_COLORS[site.province] || '#166534';
      const ratio = site.totalUnits / maxUnits;
      const radius = Math.max(8, Math.min(28, 8 + Math.sqrt(ratio) * 20));

      // Scaled highlight halo circle
      const circle = new CircleMarker([site.lat, site.lng], {
        radius,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.28,
      }).addTo(map);

      // Custom crisp pin marker (avoids broken default webpack marker-icon.png)
      const pinIcon = divIcon({
        className: 'car-delivery-pin',
        html: `<div style="
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: ${color};
          border: 2.5px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.35);
          cursor: pointer;
        "></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
        popupAnchor: [0, -8],
      });

      const productListHtml = site.topProducts
        .slice(0, 4)
        .map(
          (p) =>
            `<div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;padding:2px 0;border-bottom:1px dashed #e2e8f0;">
              <span style="color:#334155;font-weight:600;">${p.product}</span>
              <span style="color:#166534;font-weight:700;">${formatNumber(p.qty)} ${p.unit}</span>
            </div>`
        )
        .join('');

      const popupHtml = `
        <div style="min-width:210px;font-family:system-ui,-apple-system,sans-serif;">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${color};letter-spacing:0.04em;">
            ${site.province} • CAR
          </div>
          <div style="font-size:14px;font-weight:800;color:#0f172a;margin:2px 0 6px;">
            ${site.municipality}
          </div>
          <div style="display:flex;justify-content:space-between;background:#f8fafc;padding:6px 8px;border-radius:6px;border:1px solid #e2e8f0;margin-bottom:8px;">
            <div>
              <div style="font-size:10px;color:#64748b;">Total Delivered</div>
              <div style="font-size:13px;font-weight:800;color:#166534;">${formatNumber(site.totalUnits)} units</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:10px;color:#64748b;">Drops</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;">${site.dropCount}</div>
            </div>
          </div>
          <div style="font-size:10px;color:#475569;margin-bottom:6px;line-height:1.4;">
            <strong>Fund:</strong> ${site.fundSources.slice(0, 2).join(', ')}${site.fundSources.length > 2 ? ` +${site.fundSources.length - 2}` : ''}<br/>
            <strong>Season:</strong> ${site.seasons.slice(0, 2).join(', ')}
          </div>
          <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:4px;">
            Top Inputs Delivered
          </div>
          ${productListHtml}
        </div>
      `;

      const marker = new Marker([site.lat, site.lng], { icon: pinIcon })
        .addTo(map)
        .bindPopup(popupHtml);

      marker.on('click', () => {
        onSelectSiteRef.current(site.key);
      });
      circle.on('click', () => {
        onSelectSiteRef.current(site.key);
        marker.openPopup();
      });

      layersRef.current.push(circle, marker);
      markersRef.current.set(site.key, marker);
    });
  }, [sites]);

  // Pan & open popup ONLY when selectedSiteKey actually changes (not on background sites refresh)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedSiteKey) return;

    const targetSite = sitesRef.current.find((s) => s.key === selectedSiteKey);
    const marker = markersRef.current.get(selectedSiteKey);
    if (targetSite && marker) {
      map.flyTo([targetSite.lat, targetSite.lng], 11, { duration: 0.35 });
      marker.openPopup();
    }
  }, [selectedSiteKey]);

  const handleResetView = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    setHighlightedProvince(null);
    onSelectSiteRef.current(null);
    map.flyTo([17.32, 121.02], 8, { duration: 0.35 });
  };

  return (
    <div ref={wrapperRef} className="car-map-wrap">
      <style>{`
        .car-map-wrap {
          position: relative;
          width: 100%;
          background: #ffffff;
          overflow: hidden;
          border-radius: 10px;
        }
        .car-map-el {
          width: 100%;
          height: 500px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          z-index: 1;
        }
        .car-map-wrap:fullscreen {
          width: 100vw !important;
          height: 100vh !important;
          border-radius: 0 !important;
        }
        .car-map-wrap:fullscreen .car-map-el {
          width: 100vw !important;
          height: 100vh !important;
          border-radius: 0 !important;
          border: none !important;
        }
        @media (max-width: 640px) {
          .car-map-el { height: 340px; }
        }
      `}</style>
      <div ref={mapContainerRef} id="map" className="car-map-el" />
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 400,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={handleResetView}
          style={{
            background: '#17392b',
            color: '#ffffff',
            border: 'none',
            borderRadius: 6,
            padding: '5px 10px',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
          }}
        >
          Reset Map
        </button>
        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            padding: '5px 10px',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(0,0,0,0.10)',
          }}
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          <span>{isFullscreen ? 'Exit' : 'Full Screen'}</span>
        </button>
      </div>

      {/* Province Color Legend */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          bottom: 12,
          right: 12,
          zIndex: 400,
          background: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(4px)',
          border: '1px solid #c5d6c3',
          borderRadius: 8,
          padding: '8px 11px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.12)',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 6,
          }}
        >
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#17392b',
            }}
          >
            Provinces
          </span>
          {highlightedProvince && (
            <button
              type="button"
              onClick={() => {
                setHighlightedProvince(null);
                mapInstanceRef.current?.flyTo([17.32, 121.02], 8, { duration: 0.35 });
              }}
              style={{
                border: 'none',
                background: 'transparent',
                padding: 0,
                fontSize: 10,
                fontWeight: 700,
                color: '#7a5c12',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Show CAR
            </button>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {Object.entries(PROVINCE_COLORS).map(([province, color]) => {
            const isSelected = highlightedProvince === province;
            const isDimmed = Boolean(highlightedProvince && !isSelected);
            return (
              <button
                key={province}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSiteRef.current(null);
                  mapInstanceRef.current?.closePopup();
                  if (isSelected) {
                    setHighlightedProvince(null);
                    mapInstanceRef.current?.flyTo([17.32, 121.02], 8, { duration: 0.35 });
                  } else {
                    setHighlightedProvince(province);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 6px',
                  borderRadius: 5,
                  border: isSelected ? `1px solid ${color}` : '1px solid transparent',
                  background: isSelected ? '#e9f0e8' : 'transparent',
                  fontSize: 11,
                  fontWeight: isSelected ? 700 : 600,
                  color: '#1e293b',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  textAlign: 'left',
                  opacity: isDimmed ? 0.55 : 1,
                  transition: 'all 0.15s ease',
                }}
                title={
                  isSelected
                    ? `Click to restore full CAR border`
                    : `Click to highlight ${province} border`
                }
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: color,
                    border: '1.5px solid #ffffff',
                    boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.2)',
                    flexShrink: 0,
                    display: 'inline-block',
                  }}
                />
                <span>{province}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});
