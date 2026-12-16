import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ReportReply } from '@/domain/report/models';

import { getStatusColor } from '@/shared/utils/reportStatus';
import { formatDateTime } from '@/shared/utils/date';

import IconAngleDown from '@/shared/assets/icons/icon-angle-down.svg?react';

import styles from './ReportReplies.module.css';

export interface ReportRepliesProps {
  replies: ReportReply[];
}

/**
 * Lists the replies made to a report, the most recent first.
 * The list is folded at first, so a long list does not hide the buttons of the report.
 */
export function ReportReplies({ replies }: ReportRepliesProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = () => {
    setIsExpanded((previousValue) => !previousValue);
  };

  const sortedReplies = [...replies].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <section className={styles.replies}>
      <button
        type="button"
        className={styles.headerButton}
        onClick={toggleExpanded}
        aria-expanded={isExpanded}
      >
        <span className={styles.title}>{t('reports.details.repliesDetail')}</span>
        <IconAngleDown
          className={`${styles.chevron} ${isExpanded ? styles.chevronExpanded : ''}`}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <ul className={styles.list}>
          {sortedReplies.map((reply) => (
            <li key={reply.id} className={styles.reply}>
              <div className={styles.header}>
                <span className={styles.author}>{reply.authorName}</span>
                <span className={styles.date}>{formatDateTime(reply.date)}</span>
              </div>
              <span className={styles.status}>
                <span
                  className={styles.statusIndicator}
                  style={{ backgroundColor: getStatusColor(reply.status) }}
                />
                {t(`reports.status.${reply.status}`, reply.status)}
              </span>
              {reply.title && <p className={styles.replyTitle}>{reply.title}</p>}
              {reply.content && <p className={styles.content}>{reply.content}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
