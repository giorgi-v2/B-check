import { HttpInterceptorFn } from '@angular/common/http';

export const loggingInterceptor: HttpInterceptorFn = (request, next) => {
  console.log(request.method, request.urlWithParams);
  return next(request);
};