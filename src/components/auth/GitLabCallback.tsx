import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';
import { LoadingScreen } from '@/components/shell/full-screen';
import { toast } from '@/patio-ui/react';

// El efecto puede correr más de una vez con el mismo código y GitLab acepta solo el primero:
// un intento rechazado no significa que el ingreso haya fallado.
let pendingAttempts = 0;

export const GitLabCallback = () => {
  const [searchParams] = useSearchParams();
  const { exchangeCodeForToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const code = searchParams.get('code');
    
    if (code) {
      const authenticate = async () => {
        pendingAttempts += 1;
        try {
          await exchangeCodeForToken(code);
          // Redirigir al home después de autenticación exitosa
          navigate('/');
        } catch (error) {
          console.error('Error en la autenticación:', error);
          navigate('/login');
        } finally {
          pendingAttempts -= 1;
          if (pendingAttempts === 0 && !localStorage.getItem('gitlab_user')) {
            toast('No pudimos iniciar sesión con GitLab. Probá de nuevo.', { tone: 'danger' });
          }
        }
      };

      authenticate();
    } else {
      navigate('/');
    }
  }, [searchParams, exchangeCodeForToken, navigate]);

  return <LoadingScreen message="Iniciando sesión con GitLab…" />;
};
