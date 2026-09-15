'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import { buildSession, saveSession, validateLoginCredentials } from '@/lib/auth';
import { colors } from '@/theme/theme';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function LoginPage() {
  const router = useRouter();
  const { mode } = useAppTheme();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  const demoCredentials = useMemo(
    () => ({ username: 'admin', password: 'admin123' }),
    [],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateLoginCredentials(username, password);

    if (!result.valid || !result.user) {
      setError(result.message ?? 'Login failed.');
      return;
    }

    const session = buildSession(result.user.username);
    saveSession(session);
    setError('');
    router.push('/');
  };

  const pageBackground =
    mode === 'dark'
      ? 'radial-gradient(circle at top, rgba(99,102,241,0.22), rgba(11,15,25,1) 45%)'
      : 'radial-gradient(circle at top, rgba(99,102,241,0.12), rgba(243,246,251,1) 42%)';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: pageBackground,
        px: 2,
      }}
    >
      <Card
        sx={{
          width: '100%',
          maxWidth: 440,
          backgroundColor: colors.paper,
          border: `1px solid ${colors.border}`,
          borderRadius: 3,
          boxShadow:
            mode === 'dark'
              ? '0 20px 60px rgba(15, 23, 42, 0.6)'
              : '0 18px 50px rgba(148, 163, 184, 0.28)',
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <Typography
            variant="h4"
            sx={{
              fontFamily: 'Outfit, sans-serif',
              fontWeight: 700,
              mb: 1,
              color: colors.text,
            }}
          >
            Login
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: colors.textSecondary,
              mb: 3,
            }}
          >
            Use the demo account to access the portfolio dashboard.
          </Typography>

          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              fullWidth
              autoComplete="username"
              sx={{
                '& .MuiInputBase-input': { color: colors.text },
                '& .MuiInputLabel-root': { color: colors.textSecondary },
                '& .MuiOutlinedInput-root': {
                  backgroundColor: colors.background,
                  '& fieldset': { borderColor: colors.border },
                  '&:hover fieldset': { borderColor: colors.primary },
                  '&.Mui-focused fieldset': { borderColor: colors.primary },
                },
              }}
            />

            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              fullWidth
              autoComplete="current-password"
              sx={{
                '& .MuiInputBase-input': { color: colors.text },
                '& .MuiInputLabel-root': { color: colors.textSecondary },
                '& .MuiOutlinedInput-root': {
                  backgroundColor: colors.background,
                  '& fieldset': { borderColor: colors.border },
                  '&:hover fieldset': { borderColor: colors.primary },
                  '&.Mui-focused fieldset': { borderColor: colors.primary },
                },
              }}
            />

            {error ? (
              <Alert severity="error" sx={{ borderRadius: 2 }}>
                {error}
              </Alert>
            ) : null}

            <Button
              type="submit"
              variant="contained"
              size="large"
              sx={{
                mt: 1,
                backgroundColor: colors.primary,
                '&:hover': {
                  backgroundColor: mode === 'dark' ? '#4f46e5' : '#4338ca',
                },
              }}
            >
              Sign in
            </Button>
          </Box>

          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 3,
              color: colors.textSecondary,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            Demo account: {demoCredentials.username} / {demoCredentials.password}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
