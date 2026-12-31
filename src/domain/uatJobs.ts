// Only UAT names with a slash use the folder syntax. Keep spaces inside job names.
export function parseFolderJobs(job: string): string[][] | undefined {
  const paths = job.split(';').map(path => path.split('/').map(segment => segment.trim()));
  if (paths.length > 2 || paths.some(parts => parts.length < 2 ||
      parts.some(s => !s || s === '.' || s === '..' || /[:\\\x00-\x1f]/.test(s)))) return;
  return paths;
}
