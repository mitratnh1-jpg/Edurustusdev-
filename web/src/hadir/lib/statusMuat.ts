interface Status {
  data: unknown;
  isError: boolean;
  fetchStatus: string;
}

export const belumTermuat = (q: Status): boolean =>
  q.data === undefined && (q.fetchStatus === 'paused' || (q.isError && q.fetchStatus === 'idle'));
