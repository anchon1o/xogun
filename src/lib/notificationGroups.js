// Plan 46.2: avisos iguais seguidos (mesmo tipo, título e ligazón) amósanse xuntos na campá.
// A lista chega da máis nova á máis vella; cada grupo leva o máis novo como cabeza.
export function groupNotifications(list) {
  const groups = []
  for (const n of list || []) {
    const last = groups[groups.length - 1]
    const head = last?.items[0]
    if (head && n.link && head.link === n.link && head.type === n.type && head.title === n.title) last.items.push(n)
    else groups.push({ key: n.id, items: [n] })
  }
  return groups.map(g => ({
    ...g,
    head: g.items[0],
    ids: g.items.map(x => x.id),
    unread: g.items.some(x => !x.read),
  }))
}
