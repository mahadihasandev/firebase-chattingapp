import { createSlice } from "@reduxjs/toolkit";

const getInitialChat = () => {
  if (typeof window === "undefined") return null;
  const cached = window.localStorage.getItem("friendLists");
  return cached ? JSON.parse(cached) : null;
};

const chatSlice = createSlice({
  name: "chatTarget",
  initialState: {
    value: getInitialChat(),
  },
  reducers: {
    setChatTarget: (state, action) => {
      state.value = action.payload;
      if (typeof window !== "undefined") {
        if (action.payload) {
          window.localStorage.setItem("friendLists", JSON.stringify(action.payload));
        } else {
          window.localStorage.removeItem("friendLists");
        }
      }
    },
  },
});

export const { setChatTarget } = chatSlice.actions;
export default chatSlice.reducer;
