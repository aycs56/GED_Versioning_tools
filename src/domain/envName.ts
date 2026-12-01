export const validEnvName = (name: string): boolean =>
  /^(CN|VN|OTHER)\s+\S+/.test(name) || /^DCS(\s|$)/.test(name) || /^Lotto PCSO$/.test(name);

export const farmOf = (name: string): string => name.replace(/^(CN|VN|OTHER)\s+/, '');
