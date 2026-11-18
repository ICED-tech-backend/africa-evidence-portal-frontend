/** Service registry. Swap mock implementations for Django-backed ones here. */
import { mockOpenAlex } from './mock/openalex';
import { mockTransferability } from './mock/transferability';
import { mockAssistant } from './mock/assistant';

export const services = {
  openAlex: mockOpenAlex,
  transferability: mockTransferability,
  assistant: mockAssistant,
};

export * from './contracts';
