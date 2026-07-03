export const getUserRole = (user) => {
  if (user?.role?.name) {
    return user.role.name;
  }
  if (typeof user?.role === "string") {
    return user.role;
  }

  if (user?.is_staff && user?.is_superuser) {
    return "Admin";
  }

  return "Employee";
};