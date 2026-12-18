import { Redirect } from 'expo-router';

/** The library is the exercise picker in browse mode. */
export default function Library() {
  return <Redirect href={{ pathname: '/picker', params: { mode: 'browse' } }} />;
}
