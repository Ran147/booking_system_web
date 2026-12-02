export interface ServiceSelectionStepPageObject {
  readonly clickRetry: () => Promise<void>;
  readonly clickNextPage: () => Promise<void>;
  readonly clickPreviousPage: () => Promise<void>;
  readonly selectNextWithKeyboard: (serviceName: string) => Promise<void>;
  readonly clickContinue: () => Promise<void>;
  readonly findServiceOption: (serviceName: string) => Promise<HTMLElement>;
  readonly getContinueButton: () => HTMLElement;
  readonly getServiceOption: (serviceName: string) => HTMLElement;
  readonly selectService: (serviceName: string) => Promise<void>;
}
