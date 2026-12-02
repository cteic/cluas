import { createCommitlintConfig } from '@cteic/commitlint-config';

export default createCommitlintConfig({
  scopes: ['web', 'deploy', 'keys-service', 'marking-service', 'ci', 'deps', 'docs'],
});
