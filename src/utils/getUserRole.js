export const getUserRole = (user) => {
  if (user?.is_staff && user?.is_superuser) {
    return "Admin";
  }

  return "Employee";
};