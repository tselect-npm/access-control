// biome-ignore lint/suspicious/noExplicitAny: environments are arbitrary caller data, read back by consumers through Access#getEnvironment()
export type TEnvironment = { [key: string]: any };
