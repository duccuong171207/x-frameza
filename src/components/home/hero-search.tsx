'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = React.useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
      className="mx-auto flex max-w-xl items-center gap-2"
    >
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title, tag, or creator…"
          className="h-12 pl-10 text-base bg-background/80 backdrop-blur"
        />
      </div>
      <Button type="submit" size="lg" className="h-12">Search</Button>
    </form>
  );
}
