
export const jwtConfig = {
  secret: process.env.JWT_SECRET as string,
  expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as string,
};

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is not set");
}