import { PostEditorPage } from "../editor-page";

export default async function EditPostPage({ params }: PageProps<"/[lang]/portal/media/posts/[id]">) {
  const { id } = await params;
  return <PostEditorPage id={id} />;
}
