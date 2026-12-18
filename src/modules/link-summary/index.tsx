'use client';

import { useState, type FormEvent } from 'react';
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import SummarizeRoundedIcon from '@mui/icons-material/SummarizeRounded';
import SectionHeading from '@/components/atoms/SectionHeading';
import { authorization } from '@/lib/session';
import { colors } from '@/theme/theme';

interface SummaryResult {
  sourceUrl: string;
  title: string;
  summary: string;
  keyPoints: string[];
}

export default function LinkSummaryModule() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/link-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...await authorization() },
        body: JSON.stringify({ url: url.trim() }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : 'สรุปลิงก์ไม่สำเร็จ กรุณาลองอีกครั้ง',
        );
      }

      setResult(payload as SummaryResult);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'เชื่อมต่อบริการไม่สำเร็จ กรุณาลองอีกครั้ง',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1120, mx: 'auto', py: { xs: 1, md: 3 } }}>
      <SectionHeading
        eyebrow="WEB TOOL"
        title="สรุปเนื้อหาจากลิงก์"
        description="วางลิงก์บทความสาธารณะเพื่ออ่านและสรุปเป็นภาษาไทย"
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(280px, 0.8fr) minmax(0, 1.2fr)' },
          alignItems: 'start',
          gap: { xs: 3, md: 4 },
        }}
      >
        <Paper component="form" onSubmit={handleSubmit} sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h5" sx={{ color: colors.text, fontWeight: 700, mb: 2 }}>
            ลิงก์ต้นทาง
          </Typography>

          <TextField
            fullWidth
            required
            type="url"
            label="URL ของบทความ"
            placeholder="https://example.com/article"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            // inputProps={{ maxLength: 2048 }}

            sx={{ mb: 2 }}
          />

          {error && (
            <Alert severity="error" role="alert" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={isSubmitting || !url.trim()}
            startIcon={isSubmitting ? <LinkRoundedIcon /> : <SummarizeRoundedIcon />}
            sx={{ minHeight: 48 }}
          >
            {isSubmitting ? 'กำลังอ่านและสรุป...' : 'สรุปเนื้อหา'}
          </Button>
        </Paper>

        {result ? (
          <Paper component="section" aria-live="polite" sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="overline" sx={{ color: colors.textSecondary }}>
              สรุปจากลิงก์
            </Typography>
            <Typography variant="h5" component="h2" sx={{ color: colors.text, fontWeight: 700, mt: 0.5 }}>
              {result.title}
            </Typography>
            <Typography
              component="a"
              href={result.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              sx={{ display: 'inline-block', mt: 1, mb: 3, overflowWrap: 'anywhere' }}
            >
              {result.sourceUrl}
            </Typography>

            <Typography component="h3" variant="h6" sx={{ color: colors.text, fontWeight: 700, mb: 1 }}>
              ใจความสำคัญ
            </Typography>
            <Typography sx={{ color: colors.text, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
              {result.summary}
            </Typography>

            {result.keyPoints.length > 0 && (
              <Box component="section" sx={{ mt: 3 }}>
                <Typography component="h3" variant="h6" sx={{ color: colors.text, fontWeight: 700, mb: 1 }}>
                  ประเด็นสำคัญ
                </Typography>
                <Box component="ul" sx={{ pl: 3, color: colors.text, '& li': { mb: 1, lineHeight: 1.6 } }}>
                  {result.keyPoints.map((point, index) => (
                    <li key={`${index}-${point}`}>{point}</li>
                  ))}
                </Box>
              </Box>
            )}
          </Paper>
        ) : (
          <Box
            component="section"
            aria-live="polite"
            sx={{ minHeight: 220, border: `3px solid ${colors.border}`, p: { xs: 2, sm: 3 } }}
          >
            <Typography variant="h5" component="h2" sx={{ color: colors.text, fontWeight: 700, mb: 1 }}>
              ผลสรุป
            </Typography>
            <Typography sx={{ color: colors.textSecondary, lineHeight: 1.7 }}>
              ผลสรุปและประเด็นสำคัญจะแสดงตรงนี้
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}