import { t } from '../../../shr/domain/dictionary';
import { OptionIcon } from '../../../shr/components/OptionIcon';
import { resolveSemanticIconKey } from '../../../shr/icons/semanticConcepts';
import { useState } from 'react';
import { PageContainer } from '../../../shr/components/ui';
import { GUIDE_CONTENT } from './content';
import type { GuideChapter, GuideSection } from './types';
import { UI_TOKENS } from '../../../shr/ui/uiTokens';

function CalloutBox({ tone, text }: { tone: string; text: string }) {
  const colors: Record<string, { bg: string; color: string; icon: string }> = {
    info:    { bg: 'rgba(2,132,199,.08)',   color: 'var(--info)',   icon: 'alert_info' },
    warn:    { bg: 'rgba(217,119,6,.08)',   color: 'var(--warn)',   icon: 'alert_important' },
    accent:  { bg: 'var(--accent-soft)',    color: 'var(--accent)', icon: 'alert_info' },
    danger:  { bg: 'rgba(220,38,38,.08)',   color: 'var(--danger)', icon: 'alert_critical' },
  };
  const c = colors[tone] || colors.info;
  return (
    <div style={{
      display: 'flex',
      gap: 8,
      padding: '10px 12px',
      background: c.bg,
      borderRadius: 'var(--r-md)',
      color: c.color,
      fontSize: 'var(--fs-sm)',
      lineHeight: 1.8,
      fontWeight: 600,
    }}>
      <span style={{ flexShrink: 0 }}><OptionIcon icon={c.icon} prefer="svg" size={UI_TOKENS.icon.inlineHint} moduleId="set" /></span>
      <span>{text}</span>
    </div>
  );
}

function SectionView({ section }: { section: GuideSection }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      padding: '14px 16px',
      background: 'var(--card-solid)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
    }}>
      <div style={{
        fontSize: 'var(--fs-md)',
        fontWeight: 700,
        color: 'var(--text)',
        marginBottom: 2,
      }}>{section.title}</div>

      {section.paragraphs?.map((p, i) => (
        <div key={i} style={{
          fontSize: 'var(--fs-base)',
          color: 'var(--text)',
          lineHeight: 1.9,
        }}>{p}</div>
      ))}

      {section.bullets && section.bullets.length > 0 && (
        <ul style={{
          margin: 0,
          paddingRight: 20,
          fontSize: 'var(--fs-base)',
          lineHeight: 2,
          color: 'var(--text)',
        }}>
          {section.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}

      {section.table && (
        <div style={{
          overflowX: 'auto',
          borderRadius: 'var(--r-sm)',
          border: '1px solid var(--border)',
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 'var(--fs-sm)',
          }}>
            <thead>
              <tr style={{ background: 'var(--input-bg)' }}>
                {section.table.headers.map((h, i) => (
                  <th key={i} style={{
                    padding: '8px 10px',
                    textAlign: 'right',
                    fontWeight: 700,
                    color: 'var(--text)',
                    borderBottom: '1px solid var(--border)',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, i) => (
                <tr key={i} style={{
                  background: i % 2 === 1 ? 'var(--input-bg)' : 'transparent',
                }}>
                  {row.map((cell, j) => (
                    <td key={j} style={{
                      padding: '8px 10px',
                      color: 'var(--text)',
                      borderBottom: '1px solid var(--border)',
                    }}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section.callout && (
        <CalloutBox tone={section.callout.tone} text={section.callout.text} />
      )}

      {section.source && (
        <div style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--muted)',
          fontStyle: 'italic',
          paddingTop: 4,
          borderTop: '1px dashed var(--border)',
        }}>
          منبع: {section.source}
        </div>
      )}
    </div>
  );
}

function ChapterView({
  chapter,
  onBack,
}: {
  chapter: GuideChapter;
  onBack: () => void;
}) {
  return (
    <PageContainer>
      <button
        type="button"
        onClick={onBack}
        style={{
          padding: '8px 12px',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)',
          color: 'var(--text)',
          fontFamily: 'inherit',
          fontSize: 'var(--fs-sm)',
          fontWeight: 600,
          cursor: 'pointer',
          marginBottom: 10,
        }}
      >
        ← بازگشت
      </button>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: 12,
      }}>
        <span style={{ display: "inline-flex", alignItems: "center", lineHeight: 1 }}><OptionIcon icon={resolveSemanticIconKey(chapter.icon || chapter.title)} prefer="svg" size={UI_TOKENS.icon.kpiCard} moduleId="set" /></span>
        <div>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800, color: 'var(--text)' }}>
            {chapter.title}
          </div>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)' }}>
            {chapter.subtitle}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {chapter.sections.map((section, i) => (
          <SectionView key={i} section={section} />
        ))}
      </div>
    </PageContainer>
  );
}

export default function GuideTab() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedChapter = selectedId
    ? GUIDE_CONTENT.chapters.find(c => c.id === selectedId)
    : null;

  if (selectedChapter) {
    return <ChapterView chapter={selectedChapter} onBack={() => setSelectedId(null)} />;
  }

  const standardsChapters = GUIDE_CONTENT.chapters.filter(c => (c.group || 'standards') === 'standards');
  const stagesChapters = GUIDE_CONTENT.chapters.filter(c => c.group === 'stages');

  const ChapterButton = ({ ch }: { ch: GuideChapter }) => (
    <button
      type="button"
      onClick={() => setSelectedId(ch.id)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 14px',
        background: 'var(--card-solid)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        color: 'var(--text)', fontFamily: 'inherit',
        textAlign: 'right', cursor: 'pointer',
        boxShadow: '0 1px 2px rgba(15,23,42,.05)',
      }}
    >
      <span style={{
        width: 40, height: 40, borderRadius: 12,
        background: 'var(--input-bg)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 22, flexShrink: 0,
      }}><OptionIcon icon={resolveSemanticIconKey(ch.icon || ch.title)} prefer="svg" size={UI_TOKENS.icon.cardAvatar} moduleId="set" /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700 }}>{ch.title}</div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--muted)', marginTop: 2 }}>{ch.subtitle}</div>
      </div>
      <span style={{ color: 'var(--muted)', fontSize: 18 }}>‹</span>
    </button>
  );

  return (
    <PageContainer>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <AccordionSection
          icon="ui_guide_book"
          title="استانداردها"
          count={standardsChapters.length}
          defaultOpen
        >
          {standardsChapters.map(ch => <ChapterButton key={ch.id} ch={ch} />)}
        </AccordionSection>

        <AccordionSection
          icon="hatch"
          title={t('growth_stages')}
          count={stagesChapters.length}
          defaultOpen
        >
          {stagesChapters.map(ch => <ChapterButton key={ch.id} ch={ch} />)}
        </AccordionSection>
      </div>
    </PageContainer>
  );
}

function AccordionSection({
  icon, title, count, defaultOpen = true, children,
}: {
  icon: string;
  title: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{
      background: 'var(--card-solid)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
      overflow: 'hidden',
    }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 14px',
          background: 'transparent',
          border: 'none',
          color: 'var(--text)',
          fontFamily: 'inherit',
          cursor: 'pointer',
          textAlign: 'right',
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", lineHeight: 1 }}><OptionIcon icon={resolveSemanticIconKey(icon || title)} prefer="svg" size={UI_TOKENS.icon.fieldControl} moduleId="set" /></span>
        <span style={{ flex: 1, fontSize: 'var(--fs-base)', fontWeight: 700 }}>
          {title}
        </span>
        <span style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--muted)',
          background: 'var(--input-bg)',
          padding: '2px 8px',
          borderRadius: 10,
          fontWeight: 700,
        }}>{count}</span>
        <span style={{
          fontSize: 10,
          color: 'var(--muted)',
          transform: open ? 'rotate(180deg)' : 'rotate(0)',
          transition: 'transform 180ms',
          display: 'inline-block',
        }}>▼</span>
      </button>
      {open && (
        <div style={{
          padding: '0 10px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}>
          {children}
        </div>
      )}
    </div>
  );
}
