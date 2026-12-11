// Security specification test suite verifying Dirty Dozen adversarial payloads against firestore.rules.
// Intended for execution with @firebase/rules-unit-testing in an emulator environment.

export interface SecurityTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated user cannot read profile',
    operation: 'get',
    path: '/users/user_abc',
    authUid: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Attacker cannot read another user PII profile',
    operation: 'get',
    path: '/users/victim_1',
    authUid: 'attacker_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Users collection cannot be listed',
    operation: 'list',
    path: '/users',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Attacker cannot create profile under another UID',
    operation: 'create',
    path: '/users/victim_1',
    authUid: 'attacker_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Shadow field (isAdmin) rejected on user profile create',
    operation: 'create',
    path: '/users/user_abc',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Oversized name (>120 chars) rejected on user profile create',
    operation: 'create',
    path: '/users/user_abc',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Forged historical createdAt rejected (must equal request.time)',
    operation: 'create',
    path: '/users/user_abc',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Invalid path ID characters rejected',
    operation: 'create',
    path: '/users/user_abc/analyses/bad$id',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Analysis without parent user document rejected',
    operation: 'create',
    path: '/users/user_abc/analyses/analysis_1',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Mismatched userId field rejected on analysis create',
    operation: 'create',
    path: '/users/attacker_1/analyses/analysis_1',
    authUid: 'attacker_1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Immutable createdAt tampering rejected on analysis update',
    operation: 'update',
    path: '/users/user_abc/analyses/analysis_1',
    authUid: 'user_abc',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Attacker cannot list another user analyses',
    operation: 'list',
    path: '/users/victim_1/analyses',
    authUid: 'attacker_1',
    expected: 'PERMISSION_DENIED',
  },
];
