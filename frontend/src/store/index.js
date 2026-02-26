import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import quizReducer from './slices/quizSlice';
import resourcesReducer from './slices/resourceSlice';

const store = configureStore({
    reducer: {
        auth: authReducer,
        quiz: quizReducer,
        resources: resourcesReducer,
    },
});

export default store;

