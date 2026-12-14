'use client';

import React, { useEffect, useState } from 'react';

interface LiveSyncPillProps {
  lastSyncedAt?: string | number | Date | null;
  isSyncing?: boolean;
  intervalSeconds?: number;
}

export default function LiveSyncPill({
  lastSyncedAt,
  isSyncing = false,
  intervalSeconds = 15,
}: LiveSyncPillProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  let timeLabel = `Live · ${intervalSeconds}s`;
  if (isSyncing) {
    timeLabel = 'Syncing...';
  } else if (mounted && lastSyncedAt) {
    const parsed = lastSyncedAt instanceof Date ? lastSyncedAt : new Date(lastSyncedAt);
    if (!Number.isNaN(parsed.getTime())) {
      timeLabel = `Live · ${parsed.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}`;
    }
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        background: '#edf4ef',
        border: '1px solid #c6d7cc',
        color: '#17392b',
        whiteSpace: 'nowrap',
      }}
      title={`Automatically syncs live every ${intervalSeconds} seconds`}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: isSyncing ? '#d4a937' : '#2c6848',
          display: 'inline-block',
        }}
      />
      <span>{timeLabel}</span>
    </div>
  );
}
