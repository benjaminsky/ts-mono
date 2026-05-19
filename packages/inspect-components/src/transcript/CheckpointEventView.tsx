import { FC, ReactNode } from "react";

import type { CheckpointEvent } from "@tsmono/inspect-common/types";

import styles from "./CheckpointEventView.module.css";
import { EventPanel } from "./event/EventPanel";
import { formatTiming, formatTitle } from "./event/utils";
import { TranscriptIcons } from "./icons";
import { EventNode } from "./types";

interface CheckpointEventViewProps {
  eventNode: EventNode<CheckpointEvent>;
  className?: string;
}

// TODO: This could use formatTime, but that loses sub-second precision. Maybe that's fine
const formatSeconds = (ms: number): string =>
  `${(ms / 1000).toLocaleString(navigator.language, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} s`;

// TODO: Is there really no helper that renders byte counts? e.g. 1.23kb, mb, gb, etc
const formatBytes = (bytes: number): string => {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  const formatted = value.toLocaleString(navigator.language, {
    minimumFractionDigits: 0,
    maximumFractionDigits: unitIdx === 0 ? 0 : 2,
  });
  return `${formatted} ${units[unitIdx]}`;
};

const Metric: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className={styles.metric}>
    <span className={styles.label}>{label}</span>
    <span>{value}</span>
  </div>
);

const SizeAndDuration: FC<{ size_bytes: number; duration_ms: number }> = ({
  size_bytes,
  duration_ms,
}) => (
  <>
    <Metric label="Size" value={formatBytes(size_bytes)} />
    <Metric label="Duration" value={formatSeconds(duration_ms)} />
  </>
);

export const CheckpointEventView: FC<CheckpointEventViewProps> = ({
  eventNode,
  className,
}) => {
  const event = eventNode.event;
  const sandboxEntries = Object.entries(event.sandboxes);

  const sections: ReactNode[] = [
    <div key="host" className={styles.section}>
      <div className={styles.sectionTitle}>Host</div>
      <div className={styles.indented}>
        <SizeAndDuration
          size_bytes={event.host.size_bytes}
          duration_ms={event.host.duration_ms}
        />
      </div>
    </div>,
  ];

  const onlySandbox = sandboxEntries.length === 1 ? sandboxEntries[0] : null;
  if (onlySandbox) {
    const [, details] = onlySandbox;
    sections.push(
      <div key="sandbox" className={styles.section}>
        <div className={styles.sectionTitle}>Sandbox</div>
        <div className={styles.indented}>
          <SizeAndDuration
            size_bytes={details.size_bytes}
            duration_ms={details.duration_ms}
          />
        </div>
      </div>
    );
  } else if (sandboxEntries.length > 1) {
    sections.push(
      <div key="sandboxes" className={styles.section}>
        <div className={styles.sectionTitle}>Sandboxes</div>
        <div className={styles.indented}>
          {sandboxEntries.map(([name, details]) => (
            <div key={name} className={styles.section}>
              <div className={styles.sectionTitle}>{name}</div>
              <div className={styles.indented}>
                <SizeAndDuration
                  size_bytes={details.size_bytes}
                  duration_ms={details.duration_ms}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <EventPanel
      eventNodeId={eventNode.id}
      title={formatTitle(
        `Checkpoint ${event.checkpoint_id}`,
        undefined,
        event.duration_ms / 1000
      )}
      className={className}
      subTitle={
        event.timestamp
          ? formatTiming(event.timestamp, event.working_start)
          : undefined
      }
      icon={TranscriptIcons.checkpoint}
    >
      <div className={styles.panel}>
        <Metric label="Size" value={formatBytes(event.size_bytes)} />
        {sections}
      </div>
    </EventPanel>
  );
};
