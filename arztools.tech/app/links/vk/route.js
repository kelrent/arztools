export async function GET() {
  const id = process.env.VK_GROUP_ID;
  return Response.redirect(/^\d+$/.test(id) ? 'https://vk.com/club' + id : 'https://vk.com/');
}
