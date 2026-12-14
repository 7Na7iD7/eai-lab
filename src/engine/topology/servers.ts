export function pool(c: number) {
  return new Array<number>(c).fill(0)
}

export function take(servers: number[], t: number, dur: number) {
  let k = 0
  for (let i = 1; i < servers.length; i++) if (servers[i] < servers[k]) k = i
  const start = Math.max(t, servers[k])
  servers[k] = start + dur
  return { start, end: start + dur }
}
