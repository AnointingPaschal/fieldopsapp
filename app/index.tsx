import { Redirect } from 'expo-router';

export default function Index() {
  // Instantly push the user to the login screen - no loader, no waiting.
  return <Redirect href="/auth/login" />;
}
