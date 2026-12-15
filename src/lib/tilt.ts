/**
 * 메모지·사진 회전각(도). 같은 index면 항상 같은 값이고, 인접 index끼리 부호가 달라
 * 손으로 하나씩 붙인 느낌을 준다. 크기는 0.6~1.9°, 결과 범위는 −2..2.
 */
export function tiltFor(index: number): number {
  const i = Math.abs(Math.trunc(index));
  const sign = i % 2 === 0 ? -1 : 1;
  const magnitude = 0.6 + ((i * 5 + 3) % 14) / 10;
  return sign * Math.round(magnitude * 10) / 10;
}
