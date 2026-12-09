// 로그인 후 이동할 경로가 같은 사이트 안의 경로일 때만 허용한다.
export function safeNextPath(path: unknown, fallback = "/") {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    return fallback;
  }
  return path;
}
