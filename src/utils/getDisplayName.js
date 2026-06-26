export const getDisplayName = (user) => {
  const firstName = user?.first_name?.trim();
  const lastName = user?.last_name?.trim();

  let name = "";

  if (firstName) {
    name = `${firstName} ${lastName || ""}`.trim();
  } else if (lastName) {
    name = lastName;
  } else if (user?.email) {
    name = user.email.split("@")[0].replace(/\d+$/, "");
  } else {
    name = "User";
  }

  return name
    .split(" ")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};