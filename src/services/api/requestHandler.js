export const handleApiError = (error) => {
  if (error.response) {
    return error.response.data.message;
  }

  return "Something went wrong";
};