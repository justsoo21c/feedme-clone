# SSRF 검사 후 재해석(DNS rebinding) 틈

- 증상: `assertPublicHost`가 호스트를 한 번 해석해 검사하지만 `fetch`가 다시 해석하므로, TTL 0 도메인이 내부 주소로 바뀌면 통과할 수 있음.
- 근거: 코드 리뷰(low)에서 지적, `features/url-to-markdown/server/fetch-html.ts`.
- 추정 원인: 검사한 IP로 연결을 고정하지 않음.
- 시도: 없음(스펙 범위 밖 하드닝).
- 다음 단계: undici Agent `connect.lookup`으로 검사한 IP에 고정하거나 호스팅 egress 제한.
