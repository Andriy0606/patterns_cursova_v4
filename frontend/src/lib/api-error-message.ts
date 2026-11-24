type ErrorPayload = {
  message?: string;
  code?: string;
};

export function apiErrorMessage(
  status: number,
  payload: ErrorPayload | null,
  fallback: string,
): string {
  const raw = payload?.message ?? "";

  if (status === 400 || payload?.code === "FST_ERR_VALIDATION") {
    if (raw.includes("email")) {
      return "Введіть коректний формат електронної пошти";
    }
    if (raw.includes("password")) {
      return "Пароль має містити щонайменше 8 символів";
    }
    if (raw.includes("gender")) {
      return "Оберіть стать";
    }
    if (raw.includes("age")) {
      return "Вкажіть коректний вік";
    }
    if (raw.includes("height")) {
      return "Вкажіть коректний зріст";
    }
    if (raw.includes("weight")) {
      return "Вкажіть коректну вагу";
    }
    if (raw.includes("name")) {
      return "Вкажіть ім'я";
    }
    return "Перевірте правильність введених даних";
  }

  return raw || fallback;
}
