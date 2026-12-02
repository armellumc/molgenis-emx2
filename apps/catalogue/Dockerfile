####
## Build file for server side rendered (ssr) catalogue application for use with molgenis EMX2 backend
###

## Base image to have a node runtime
FROM node:24.22.3-alpine

# Used to build theme
# ENV EMX2_THEME=$EMX2_THEME

WORKDIR /

## Copy the files need from the contaxt into to image
COPY ./.output /.output

# Default port; override NUXT_PORT when running the container if needed.
EXPOSE 3000

# Set host to localhost / the docker image
ENV NUXT_HOST=0.0.0.0

# Set app port
ENV NUXT_PORT=3000

## Start the server
CMD node .output/server/index.mjs

# To run on the vm, for example using the host network ( and fill in server-location, container-name and image)
# docker run -d --network host --env NUXT_PUBLIC_API_BASE=[server-location] --name [container-name] [image]


