export async function bounded<T>(promise: Promise<T>, timeout = 9000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([promise, new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Platform startup timed out')), timeout);
  })]).finally(() => clearTimeout(timer));
}
