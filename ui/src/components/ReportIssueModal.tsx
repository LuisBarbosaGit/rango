import React, { useState } from 'react';
import { REPORT_TYPE_LABELS, type ReportType } from '@rango/shared';

export interface ReportIssueModalProps {
  establishmentName: string;
  onSubmit: (payload: { reportType: ReportType; details: string }) => Promise<void>;
}

const REPORT_TYPES = Object.keys(REPORT_TYPE_LABELS) as ReportType[];

export function ReportIssueModal({
  establishmentName,
  onSubmit,
}: ReportIssueModalProps) {
  const [open, setOpen] = useState(false);
  const [reportType, setReportType] = useState<ReportType>('wrong_hours');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = details.trim();
    if (clean.length < 3) {
      setErrorMsg('Conte rapidamente o que precisa atualizar (mínimo 3 letras).');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSubmit({ reportType, details: clean });
      setSent(true);
      setDetails('');
      window.setTimeout(() => {
        setOpen(false);
        setSent(false);
      }, 1800);
    } catch (err) {
      setErrorMsg(
        (err as Error)?.message ||
          'Não foi possível enviar agora. Tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ marginTop: 10 }}>
      <button
        type="button"
        onClick={() => {
          setSent(false);
          setErrorMsg('');
          setOpen(true);
        }}
        style={{
          minHeight: 40,
          width: '100%',
          padding: '8px 14px',
          borderRadius: 14,
          border: '1px dashed #EAD8CA',
          background: '#FFFBF7',
          color: '#78716C',
          fontWeight: 700,
          fontSize: 12.5,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        }}
      >
        <span aria-hidden="true">🚩</span>
        <span>Reportar horário ou WhatsApp desatualizado</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Reportar dados de ${establishmentName}`}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            background: 'rgba(28, 25, 23, 0.56)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 440,
              background: '#FFFFFF',
              borderRadius: 24,
              padding: 20,
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: '#111827' }}>
                  🚩 Atualizar dados do local
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#6B7280' }}>
                  {establishmentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: 'none',
                  background: '#F3EAE3',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            {sent ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: '#ECFDF5',
                  color: '#047857',
                  fontWeight: 700,
                  fontSize: 13.5,
                  textAlign: 'center',
                }}
              >
                ✅ Report enviado! A equipe Rango vai conferir em breve.
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {REPORT_TYPES.map((type) => {
                    const active = reportType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setReportType(type)}
                        style={{
                          minHeight: 36,
                          padding: '6px 12px',
                          borderRadius: 999,
                          border: active ? 'none' : '1px solid #F2E6DC',
                          background: active
                            ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                            : '#FFFBF7',
                          color: active ? '#FFFFFF' : '#374151',
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        {REPORT_TYPE_LABELS[type]}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Ex: Fechou às 22h hoje, ou o WhatsApp novo é (11) 9..."
                  rows={3}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: 12,
                    borderRadius: 14,
                    border: '1px solid #EAD8CA',
                    fontSize: 13.5,
                    resize: 'vertical',
                  }}
                />

                {errorMsg ? (
                  <div
                    role="alert"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#B91C1C',
                      background: '#FEF2F2',
                      padding: '8px 10px',
                      borderRadius: 10,
                    }}
                  >
                    {errorMsg}
                  </div>
                ) : null}

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    style={{
                      minHeight: 42,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: '1px solid #EAD8CA',
                      background: '#FFFFFF',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      minHeight: 42,
                      padding: '0 16px',
                      borderRadius: 12,
                      border: 'none',
                      background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      cursor: submitting ? 'wait' : 'pointer',
                    }}
                  >
                    {submitting ? 'Enviando...' : 'Enviar aviso'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
