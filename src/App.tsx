import { useState } from 'react';
import type { FormEvent } from 'react';
import './App.css';

type Step = 'phone' | 'code' | 'success';

type ApiErrorResponse = {
  message?: string;
  error?: string;
};

const API_BASE = import.meta.env.VITE_API_URL ?? '';

function getDigits(value: string) {
  return value.replace(/\D/g, '');
}

function getPhoneDigits(value: string) {
  const digits = getDigits(value);

  if (!digits) {
    return '';
  }

  if (digits.startsWith('8')) {
    return `7${digits.slice(1, 11)}`;
  }

  if (digits.startsWith('7')) {
    return digits.slice(0, 11);
  }

  return `7${digits.slice(0, 10)}`;
}

function formatPhone(value: string) {
  if (!value) {
    return '';
  }

  const digits = value.startsWith('7') ? value.slice(1) : value;
  const firstPart = digits.slice(0, 3);
  const secondPart = digits.slice(3, 6);
  const thirdPart = digits.slice(6, 8);
  const fourthPart = digits.slice(8, 10);

  return ['+7', firstPart, secondPart, thirdPart, fourthPart]
    .filter(Boolean)
    .join(' ');
}

async function mockPostJson<T>(url: string, body?: unknown): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  if (url === '/auth/otp') {
    return { success: true } as T;
  }

  if (url === '/users/signin') {
    const data = body as { code?: string };

    if (data.code !== '123456') {
      throw new Error('Неверный код');
    }

    return { success: true } as T;
  }

  if (url === '/users/session') {
    return {
      id: 1,
      phone: '79234232343',
      name: 'Пользователь',
    } as T;
  }

  throw new Error('Неизвестный endpoint');
}

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  if (!API_BASE) {
    return mockPostJson<T>(url, body);
  }

  const response = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;

    if (typeof data === 'string' && data.trim()) {
      throw new Error(data);
    }

    throw new Error(errorData.message || errorData.error || 'Ошибка запроса');
  }

  return data as T;
}

function App() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handlePhoneChange = (value: string) => {
    setPhone(getPhoneDigits(value));
    setPhoneError('');
    setApiError('');
  };

  const handleCodeChange = (value: string) => {
    setCode(getDigits(value).slice(0, 6));
    setCodeError('');
    setApiError('');
  };

  const handleOtpRequest = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    if (!phone) {
      setPhoneError('Поле является обязательным');
      return;
    }

    try {
      setIsLoading(true);
      setApiError('');
      await postJson('/auth/otp', { phone });
      setStep('code');
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Ошибка запроса');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (code.length !== 6) {
      setCodeError('Код должен содержать 6 цифр');
      return;
    }

    try {
      setIsLoading(true);
      setApiError('');
      await postJson('/users/signin', { phone, code });
      await postJson('/users/session');
      setStep('success');
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Ошибка запроса');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button className="close-button" type="button" aria-label="Закрыть">
          ×
        </button>

        {step === 'phone' && (
          <form className="auth-form" onSubmit={handleOtpRequest}>
            <h1>Вход в кабинет</h1>
            <p className="auth-description">
              Введите номер телефона для входа в личный кабинет
            </p>

            <label className="field">
              <input
                value={formatPhone(phone)}
                inputMode="numeric"
                placeholder="Телефон"
                onChange={(event) => handlePhoneChange(event.target.value)}
              />
              {phoneError && <span className="field-error">{phoneError}</span>}
            </label>

            {apiError && <p className="api-error">{apiError}</p>}

            <button className="primary-button" type="submit" disabled={isLoading}>
              {isLoading ? 'Отправка...' : 'Войти'}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form className="auth-form" onSubmit={handleSignIn}>
            <h1>Вход в кабинет</h1>
            <p className="auth-description">
              Введите проверочный код для входа в личный кабинет
            </p>

            <label className="field">
              <input
                value={formatPhone(phone)}
                inputMode="numeric"
                placeholder="Телефон"
                onChange={(event) => handlePhoneChange(event.target.value)}
              />
              {phoneError && <span className="field-error">{phoneError}</span>}
            </label>

            <label className="field">
              <input
                value={code}
                inputMode="numeric"
                placeholder="Проверочный код"
                onChange={(event) => handleCodeChange(event.target.value)}
              />
              {codeError && <span className="field-error">{codeError}</span>}
            </label>

            {apiError && <p className="api-error">{apiError}</p>}

            <button className="primary-button" type="submit" disabled={isLoading}>
              {isLoading ? 'Вход...' : 'Войти'}
            </button>

            <button
              className="resend-button"
              type="button"
              disabled={isLoading}
              onClick={() => handleOtpRequest()}
            >
              Отправить ещё раз
            </button>
          </form>
        )}

        {step === 'success' && (
          <div className="auth-form">
            <h1>Вы вошли</h1>
            <p className="auth-description">
              Вы успешно вошли в личный кабинет
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;