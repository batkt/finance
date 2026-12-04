import { redirect } from "next/navigation";

// Нэвтрэх хуудас нүүр хаяг (/) дээр байна. Хуучин холбоос, хавчуурга эвдрэхгүй.
export default async function Login({ searchParams }) {
  redirect((await searchParams).new !== undefined ? "/?new" : "/");
}
