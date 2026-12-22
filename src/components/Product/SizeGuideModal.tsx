import { useEffect } from 'react';
import styles from './SizeGuideModal.module.css';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  sizeChart?: Record<string, any>;
  isAr: boolean;
};

const hasValue = (v: any) => v !== undefined && v !== null && String(v).trim() !== '';

export default function SizeGuideModal({ isOpen, onClose, sizeChart, isAr }: Props) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen || !sizeChart) return null;

  const entries = Object.entries(sizeChart).filter(([, data]) => data && typeof data === 'object');
  if (entries.length === 0) return null;

  const showShirtWidth = entries.some(([, d]) => hasValue(d.shirtWidth));
  const showShirtLength = entries.some(([, d]) => hasValue(d.shirtLength));
  const showSleeve = entries.some(([, d]) => hasValue(d.sleeve));
  const showPantsLength = entries.some(([, d]) => hasValue(d.pantsLength));
  const showWeight = entries.some(([, d]) => hasValue(d.weight));

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3>{isAr ? 'دليل المقاسات' : 'Size Guide'}</h3>
          <button onClick={onClose} className={styles.closeBtn}>✕</button>
        </div>

        <div className={styles.content}>
          <div className={styles.tableWrapper}>
            <table className={styles.sizeTable} dir={isAr ? 'rtl' : 'ltr'}>
              <thead>
                <tr>
                  <th>{isAr ? 'المقاس' : 'Size'}</th>
                  {showShirtWidth && <th>{isAr ? 'العرض (سم)' : 'Width (cm)'}</th>}
                  {showShirtLength && <th>{isAr ? 'الطول (سم)' : 'Length (cm)'}</th>}
                  {showSleeve && <th>{isAr ? 'طول الكم (سم)' : 'Sleeve (cm)'}</th>}
                  {showPantsLength && <th>{isAr ? 'طول البنطلون (سم)' : 'Pants Length'}</th>}
                  {showWeight && <th>{isAr ? 'الوزن المناسب' : 'Weight'}</th>}
                </tr>
              </thead>
              <tbody>
                {entries.map(([size, data]) => (
                  <tr key={size}>
                    <td>{size}</td>
                    {showShirtWidth && <td>{hasValue(data.shirtWidth) ? data.shirtWidth : '-'}</td>}
                    {showShirtLength && <td>{hasValue(data.shirtLength) ? data.shirtLength : '-'}</td>}
                    {showSleeve && <td>{hasValue(data.sleeve) ? data.sleeve : '-'}</td>}
                    {showPantsLength && <td>{hasValue(data.pantsLength) ? data.pantsLength : '-'}</td>}
                    {showWeight && <td>{hasValue(data.weight) ? data.weight : '-'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
