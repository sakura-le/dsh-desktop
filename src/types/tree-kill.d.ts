// `tree-kill` ships no bundled types and has no @types package; declare it here.
declare module 'tree-kill' {
  function treeKill(
    pid: number,
    signal?: string | number,
    callback?: (error?: Error) => void,
  ): void;
  export = treeKill;
}
