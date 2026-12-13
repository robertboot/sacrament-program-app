export function ShareHeader({ kindLabel }: { kindLabel: string }) {
  return (
    <div className="px-4 py-3 border-b bg-background">
      <div className="text-sm font-semibold text-muted-foreground">
        {kindLabel} agenda
      </div>
    </div>
  );
}
