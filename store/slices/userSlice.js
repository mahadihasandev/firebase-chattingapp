import { createSlice } from "@reduxjs/toolkit";

const getInitialUser = () => {
  if (typeof window === "undefined") return null;
  const cached = window.localStorage.getItem("activeUser");
  return cached ? JSON.parse(cached) : null;
};

const userSlice = createSlice({
  name: "activeUser",
  initialState: {
    value: getInitialUser(),
  },
  reducers: {
    setActiveUser: (state, action) => {
      state.value = action.payload;
      if (typeof window !== "undefined") {
        if (action.payload) {
          window.localStorage.setItem("activeUser", JSON.stringify(action.payload));
        } else {
          window.localStorage.removeItem("activeUser");
        }
      }
    },
  },
});

export const { setActiveUser } = userSlice.actions;
export default userSlice.reducer;
