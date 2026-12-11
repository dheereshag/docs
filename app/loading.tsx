import { PageSpinner } from "@/components/ui/page-loader";

export default function RootLoading(): React.JSX.Element {
  return <PageSpinner label="Loading workspace..." />;
}
