export type WorkBoardRoute =
  | { name: 'inbox' }
  | { name: 'today' }
  | { name: 'projects' }
  | { name: 'project'; projectId: string }
  | { name: 'search'; query: string };

export class WorkBoardRouter {
  private route: WorkBoardRoute = { name: 'projects' };
  private readonly listeners = new Set<(route: WorkBoardRoute) => void>();
  get current(): Readonly<WorkBoardRoute> { return this.route; }
  navigate(route: WorkBoardRoute): void {
    this.route = route;
    this.listeners.forEach(listener => listener(route));
  }
  subscribe(listener: (route: WorkBoardRoute) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  destroy(): void { this.listeners.clear(); }
}
