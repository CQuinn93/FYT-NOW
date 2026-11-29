import { Redirect } from 'expo-router';
import { useStore } from '@/lib/store';

export default function Index() {
  const { profile } = useStore();
  return <Redirect href={profile ? '/today' : '/onboarding'} />;
}
