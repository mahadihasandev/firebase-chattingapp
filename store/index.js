import { configureStore } from "@reduxjs/toolkit";
import userReducer from "@/store/slices/userSlice";
import chatReducer from "@/store/slices/chatSlice";

export const store = configureStore({
  reducer: {
    activeUser: userReducer,
    friendList: chatReducer,
  },
});
