export const registerSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["name", "email", "password", "gender", "age", "height", "weight"],
    properties: {
      name: { type: "string", minLength: 1 },
      email: { type: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
      password: { type: "string", minLength: 8 },
      gender: { type: "string", enum: ["Жіноча", "Чоловіча"] },
      age: { type: "integer", minimum: 1 },
      height: { type: "number", exclusiveMinimum: 0 },
      weight: { type: "number", exclusiveMinimum: 0 },
    },
  },
} as const;

export type RegisterBody = {
  name: string;
  email: string;
  password: string;
  gender: "Жіноча" | "Чоловіча";
  age: number;
  height: number;
  weight: number;
};



export const loginSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["email", "password"],
    properties: {
      email: { type: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
      password: { type: "string", minLength: 8 },
    },
  },
} as const;

export type LoginBody = {
  email: string;
  password: string;
};

export const sessionSchema = {
  response: {
    200: {
      type: "object",
      additionalProperties: false,
      required: ["id", "name", "role"],
      properties: {
        id: { type: "integer" },
        name: { type: "string" },
        role: { type: "string" },
      },
    },
  },
} as const;

export const changePasswordSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["email", "password", "passwordConfirm"],
    properties: {
      email: { type: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
      password: { type: "string", minLength: 8 },
      passwordConfirm: { type: "string", minLength: 8 },
    },
  },
  response: {
    200: {
      type: "object",
      additionalProperties: false,
      required: ["ok"],
      properties: {
        ok: { type: "boolean" },
      },
    },
  },
} as const;

export type ChangePasswordBody = {
  email: string;
  password: string;
  passwordConfirm: string;
};