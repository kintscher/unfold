import { Chat } from '@/components/chat';
import { isDemoOnly, listModels } from '@/lib/models';

export const dynamic = 'force-dynamic';

export default function Page() {
  return <Chat models={listModels()} demoOnly={isDemoOnly()} />;
}
