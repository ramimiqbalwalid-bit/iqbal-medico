export function createEmployeeEmail(userId: string) {
  const normalizedId = userId.trim().toLowerCase();

  if (!/^[a-z0-9._-]{4,20}$/.test(normalizedId)) {
    throw new Error(
      "User ID must be 4-20 characters and contain only letters, numbers, dots, underscores or hyphens."
    );
  }

  return `${normalizedId}@iqbalmedico.test`;
}