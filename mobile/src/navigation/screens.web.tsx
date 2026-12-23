import { onDemand } from '../ui/onDemand.web';

/**
 * What most visitors open first comes with the page: the landing page, Home, Explore and the item
 * pages. The rest is fetched when someone goes there.
 */
export { ExploreScreen } from '../features/explore/ExploreScreen';
export { HomeScreen } from '../features/home/HomeScreen';
export { EventScreen } from '../features/item/EventScreen';
export { NotFoundScreen } from '../features/item/ItemFrame';
export { PlaceScreen } from '../features/item/PlaceScreen';
export { UpdateScreen } from '../features/item/UpdateScreen';
export { LandingScreen } from '../features/landing/LandingScreen';

const account = () => import('./accountScreens');
const organizer = () => import('../features/organizer/OrganizerScreen');
const post = () => import('../features/compose/PostScreen');
const staff = () => import('../features/staff/StaffScreen');

export const BlockedScreen = onDemand(async () => (await account()).BlockedScreen);
export const DeleteAccountScreen = onDemand(async () => (await account()).DeleteAccountScreen);
export const DetailsScreen = onDemand(async () => (await account()).DetailsScreen);
export const HelpScreen = onDemand(async () => (await account()).HelpScreen);
export const HowItWorksScreen = onDemand(async () => (await account()).HowItWorksScreen);
export const LoginScreen = onDemand(async () => (await account()).LoginScreen);
export const ProfileScreen = onDemand(async () => (await account()).ProfileScreen);
export const RegisterScreen = onDemand(async () => (await account()).RegisterScreen);
export const SettingsScreen = onDemand(async () => (await account()).SettingsScreen);
export const OrganizerScreen = onDemand(async () => (await organizer()).OrganizerScreen);
export const PostScreen = onDemand(async () => (await post()).PostScreen);
export const StaffScreen = onDemand(async () => (await staff()).StaffScreen);
