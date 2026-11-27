import { PrismaService } from '../prisma/prisma.service';

type CategoryPathNode = { id: string; name: string; parentId: string | null };

/** Resolve only the ancestors needed by this bounded set of search results. */
export async function categorySearchPaths(prisma: PrismaService, matches: CategoryPathNode[]) {
  const nodes = new Map(matches.map((item) => [item.id, item]));
  const requested = new Set(nodes.keys());
  let pending = matches.flatMap((item) => (item.parentId ? [item.parentId] : []));
  while (pending.length) {
    const ids = [...new Set(pending)].filter((id) => !requested.has(id));
    if (!ids.length) break;
    ids.forEach((id) => requested.add(id));
    const parents = await prisma.category.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, parentId: true },
    });
    parents.forEach((item) => nodes.set(item.id, item));
    pending = parents.flatMap((item) => (item.parentId ? [item.parentId] : []));
  }
  return new Map(
    matches.map((match) => {
      const path: string[] = [];
      const visited = new Set<string>();
      let node: CategoryPathNode | undefined = match;
      while (node && !visited.has(node.id)) {
        visited.add(node.id);
        path.unshift(node.name);
        node = node.parentId ? nodes.get(node.parentId) : undefined;
      }
      return [match.id, path.join(' / ')];
    }),
  );
}
