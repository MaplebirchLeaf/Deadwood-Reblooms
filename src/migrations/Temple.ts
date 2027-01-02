export default function convertTemple(): void {
  const duties = V.Temple?.duties;
  const archive = duties?.archive;
  if (archive && 'topics' in archive && Array.isArray(archive.topics)) duties.archive = archive.topics;
}
