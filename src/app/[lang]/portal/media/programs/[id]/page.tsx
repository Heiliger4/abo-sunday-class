import { ProgramEditorPage } from "../editor-page";

export default async function EditProgramPage({ params }: PageProps<"/[lang]/portal/media/programs/[id]">) {
  const { id } = await params;
  return <ProgramEditorPage id={id} />;
}
