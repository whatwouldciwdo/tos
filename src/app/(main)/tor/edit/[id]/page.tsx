import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditTorPage({ params }: PageProps) {
  const { id } = await params;
  
  redirect(`/tor/create?id=${id}`);
}
