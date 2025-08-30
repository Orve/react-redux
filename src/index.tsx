import React from 'react'
import ReactDOM from 'react-dom/client'
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux'
import { reducer } from './reducer'
import { GlobalStyle } from './GlobalStyle'
import { App } from './App'

const store = configureStore({ reducer });
 
const root = ReactDOM.createRoot(document.getElementById('app') as HTMLElement)
root.render(
  <Provider store={store}>
    <GlobalStyle />
    <App />
  </Provider>,
)
